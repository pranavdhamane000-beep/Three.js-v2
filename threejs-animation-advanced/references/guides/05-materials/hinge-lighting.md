[All guides](../index.md)  /  [Material optics, wear and aging](index.md)

# Layer calculation, lighting comparisons and rope example

**Guide 05** · Corrected PDF 34–37 · Original pages 39–42 · [Page map](../coverage.md)

> **Correction check.** The audit revises the blur implementation, color transfer, layer arithmetic and lighting in the hinge example. The skin section has a separate correction to its diffuse term. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Hinge field, aging and sample verification](study-hinge.md)

**Related topics**  
[05 · hinge](hinge.md) · [05 · aging](aging.md) · [06 · interaction](../06-motion/interaction.md) · [06 · door](../06-motion/door.md)

---

### G05-06.3 One sample point through the layer calculation

The numbers below were computed by the deterministic script shipped with this guide's sources (hinge_calc.py; same hash constants and gates as Listing 6-1). The sample sits in the lower crevice corner region of the knuckle side face: p = (-0.0405, 0.0020, 0.0037) m, planar UV = (0.04167, 0.06250). Authored region fields there: edge distance 2.6 mm (edgeN = 2.6/6.0), curvature 0.42, accessibility 0.86, moisture 0.78, shelter 0.31, touch 0.75, pivot 0.5, and age = 1.0 (weathered).

1. Masks. fBm samples: chip field 0.5096 (gate smoothstep(0.48, 0.58) gives 0.2104), oxide field 0.5928, streak field 0.7022. Edge mask = 1 - smoothstep(0, 1, 2.6/6.0) = 0.5994. Chip = 0.5994 x (0.35 + 0.65 x 0.2104) x (0.6 + 0.4 x 0.42) x 0.86 x doseChip(1.0) = 0.1927 - a partial chip, the paint film beginning to fail. Oxide = smoothstep(0.45, 0.75, 0.5928) x 0.78 = 0.3258. Streaks = smoothstep(0.55, 0.85, 0.7022) x (1 - 0.31) x (0.4 + 0.6 x 0.75) = 0.2998. Polish = smoothstep(0.6, 0.95, 0.75) x 0.5 = 0.3936.

2. Roughness chain: paint 0.42 -&gt; chip lerp to substrate 0.24 gives 0.3853 -&gt; oxide lerp to 0.78 gives 0.5139 -&gt; polish lerp to 0.14 gives 0.3667. Metalness = chip = 0.19 (partial exposure). AO field = 0.55 + 0.45 x (1 - 0.78 x 0.6) = 0.7894.

3. Albedo chain: paint x oxide mix gives (0.1290, 0.1022, 0.1204); streak tint at 35% gives (0.1202, 0.0976, 0.1171); chip lerp to iron F0 gives final linear (0.2454, 0.2291, 0.2448), luminance 0.2337.

4. Fresnel. View vector V = (0.9487, 0.2942, 0.1155), theta = 18.4° from the side-face normal. Paint dielectric F = 0.0400 (essentially F0 - flat angles show nothing yet); iron F = (0.7700, 0.7800, 0.7800). The dielectric curve for reference: 0.0400 at 0°, 0.0400 at 30°, 0.0700 at 60°, 0.4099 at 80°.

5. Light response. Key DirectionalLight intensity 3.0 at (-6, 9, 4) (Guide 03 p. 4 recipe): NdotL = 0.5256, incident E = 1.5767. Weathered Lambert diffuse radiance = (0.1232, 0.1150, 0.1229), luminance 0.1173. The intact paint alone would give 0.0499; the bare-steel chip case (chip = 1) gives (0.3865, 0.3915, 0.3915), luminance 0.3904.

6. ORM quantization: R(AO) = 201, G(rough) = 94, B(metal) = 49; decoded (0.7882, 0.3686, 0.1922), max quantization error 0.0019 - inside one u8 LSB, as the parity convention requires.

What the numbers teach The weathered sample is only 2.4x brighter than intact paint in diffuse luminance, while a full chip is 7.8x - partial masks keep the energy budget believable; full-substrate swaps must stay sparse. The dielectric Fresnel at 18° is indistinguishable from F0 (0.0400 vs 0.0400): flat-on views cannot diagnose Fresnel errors, which is why the grazing shot exists in G05-05.1.

#### Original Guide Page 40

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 37 -->

### G05-06.4 Three states under identical light

The states are parameter sets of the same field model, rendered in one scene with one rig (Listing 6-2): new = age 0 with uniform satin roughness 0.35; handled = age 0.35 with touch dose active and pivot polish starting; weathered = age 1.0 as computed above. Identical light means: same DirectionalLight key (warm 0xfff1d8 at intensity 3.0, fitted by applySunFit to the hinge bounds), same cool hemisphere fill (0.22), same procedural HDR environment (sky (0.2, 0.3, 0.45), ground (0.045, 0.04, 0.03), two soft panels) at environmentIntensity 0.6, same NeutralToneMapping at exposure 1.0, same camera (fov 42°, aspect to output, at (0.34, 0.12, 0.05) for the sample shot used in the numbers). The comparison criterion is the one from G05-05.1: broad, grazing and back shots per state; the new hinge must read as factory, the handled one as used-but-cared-for (touch darkening on the handle side, faint pivot shine), the weathered one as outdoor-old (edge chips clustering, crevice oxide, rain streaks coherent with the wind vector, none of it on the underside).

Listing 6-2 hinge-example.mjs - scene assembly, three states, entry point (author-written reference code; unexecuted; API

verified against three@0.187.0)

````js
import * as THREE from 'three';
import { makeRasterRig, makeHDR, installLegacyIBL, applySunFit } from './realism-env.mjs';
import { bakeHingeMaps, bindHingeMaterial, HINGE_PARAMS } from './hinge-maps.mjs';
import { addReferenceSet, setShot, SHOTS } from './diagnosis-harness.mjs';
// Deterministic frame contract: t = frameIndex / fps; no wall-clock reads.
const SHOT = { width: 1280, height: 720, fps: 30, frameCount: 90, seed: 7 };
export function buildHingeScene({ age = 1.0 } = {}) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, SHOT.width / SHOT.height, 0.01, 5);
  camera.position.set(0.34, 0.12, 0.05);          // sample-point inspection shot
  camera.lookAt(0, 0.06, 0);
  // ---- geometry: two leaves + barrel; mask attributes registered ----
  const leafGeo = new THREE.BoxGeometry(0.060, 0.088, 0.005);
  const barrelGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.120, 24, 1, true);
  addMaskAttributes(leafGeo);                      // edgeDist / curv / acc
  const hinge = new THREE.Group();
  const leafA = new THREE.Mesh(leafGeo, null);
  const leafB = new THREE.Mesh(leafGeo.clone(), null);
  leafB.rotation.y = Math.PI / 2; leafB.position.set(0.03, 0, 0.03);
  const barrel = new THREE.Mesh(barrelGeo, null); barrel.rotation.x = Math.PI / 2;
  hinge.add(leafA, leafB, barrel);
  // ---- maps: one field model, three ages (states share one baker) ----
  const params = { ...HINGE_PARAMS, age };
  const maps = bakeHingeMaps(1024, 512, params);
  const material = bindHingeMaterial(age >= 1 ? 'weathered' : 'plain', maps);
  [leafA, leafB, barrel].forEach((m) => { m.material = material;
    m.castShadow = m.receiveShadow = true; });
  scene.add(hinge);
  // ---- lighting: fitted key, hemisphere fill, procedural IBL ----
  const rig = makeRasterRig(THREE, scene,
    { min: [-0.12, -0.02, -0.12], max: [0.12, 0.12, 0.12],
      style: 'cinematic', mapSize: 1024, back: [-1, 2, 1] });
  const raw = makeHDR(THREE, 512, {
    sky: [0.2, 0.3, 0.45], ground: [0.045, 0.04, 0.03],
    panels: [{ direction: [-1, 1, 1], radius: 0.28, rgb: [5, 4, 3] },
             { direction: [1, 0.5, -1], radius: 0.35, rgb: [1, 2, 4] }] });
  const ibl = { dispose() { /* attached below after renderer exists */ } };
  const reference = addReferenceSet(THREE, scene, { x: 0.0, z: -0.25 });
  // ---- output contract: one tone map, one conversion ----
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(SHOT.width, SHOT.height);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;     // A.2 correction, not PCFSoft
  renderer.toneMapping = THREE.NeutralToneMapping;  // product-style output
````

#### Original Guide Page 41

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 38 -->

````js
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const iblOwner = installLegacyIBL(THREE, renderer, scene, raw, 0.6);
  return {
    scene, camera, renderer, rig, shots: SHOTS, setShot: (n) => setShot(rig, n),
    frameTime(frame) { return frame / SHOT.fps; },
    dispose() {
      iblOwner.dispose(); raw.dispose(); rig.dispose(); reference.dispose();
      maps.albedoTex.dispose(); maps.normalTex.dispose(); maps.ormTex.dispose();
      material.dispose();
      leafGeo.dispose(); barrelGeo.dispose();
      renderer.dispose();
    },
  };
}
function addMaskAttributes(geometry) {
  const pos = geometry.attributes.position, n = pos.count;
  const edge = new Float32Array(n), curv = new Float32Array(n), acc = new Float32Array(n);
  geometry.computeVertexNormals();
  const nrm = geometry.attributes.normal;
  // dihedral-hard edges: mark vertices near sharp box edges by position
  for (let i = 0; i < n; i++) {
    const x = Math.abs(pos.getX(i)) * 1000, y = Math.abs(pos.getY(i)) * 1000,
          z = Math.abs(pos.getZ(i)) * 1000;
    const nearEdge = (x > 29 && z > 2) || (y > 43 && z > 2);   // mm, box-local
    edge[i] = nearEdge ? 0.4 : 3.5 + 4 * Math.min(1, (30 - x) / 30);
    curv[i] = nearEdge ? 0.85 : 0.35;
    acc[i]  = pos.getZ(i) > 0 ? 0.9 : 0.65;                    // outward face
  }
  geometry.setAttribute('edgeDist', new THREE.BufferAttribute(edge, 1));
  geometry.setAttribute('curv', new THREE.BufferAttribute(curv, 1));
  geometry.setAttribute('acc', new THREE.BufferAttribute(acc, 1));
  void nrm; // tangents are derived per-pixel (G05-01.5); no attribute needed
}
// ---- entry point: render the three diagnostic shots for one state ----
export async function renderStates() {
  for (const age of [0.0, 0.35, 1.0]) {
    const app = buildHingeScene({ age });
    for (const shotName of ['broad', 'grazing', 'back']) {
      app.setShot(shotName);
      const frame = Math.floor(0.5 * SHOT.frameCount);   // mid-shot pose
      const t = app.frameTime(frame);                    // t = frame / fps
      void t;                                            // fields are closed-form
      app.renderer.render(app.scene, app.camera);
      // capture canvas PNG here (implementation phase)
    }
    app.dispose();                                       // explicit ownership
  }
}
````

Walkthrough of the paper path, brief to output: the brief fixes material class (painted steel, G05-02.2/2.4), scale (millimetre bands per G05-03.5), and the story (touch, pivot, crevice, rain); geometry registers edgeDist/curv/acc and the planar UVs; the field model combines five seeded masks with dose curves; the baker emits albedo + ORM + normal with correct tags; the rig fits shadows to the hinge bounds, the environment is baked and installed through PMREM with its owner; the three diagnostic shots render with one tone map and one output conversion; disposal removes every resource. Every step's parameters were either computed (hinge_calc.py) or verified against the r187 source - nothing in the path points outside this PDF.

#### Original Guide Page 42

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 39 -->

### G05-06.5 Contrasting example: polypropylene rope (fibrous)

A 12 mm braided rope next to the hinge in the same light exercises a different optical model with the same machinery. Optics: dielectric fibers (F0 about 0.04), strong grazing back-scatter (sheen 1.0, sheenRoughness 0.5), twist-direction anisotropy, no paint layers - the albedo is the fiber polymer plus dirt. Field model: braid period about 3.5 mm (7 strands over 12 mm diameter -&gt; 20.5 texels/mm on a 1024 wrap map, 72 texels per braid period - comfortably above the 2-texel floor), abrasion whitening where the rope runs over the cleaver edge (roughness up 0.75 to 0.9, albedo up and desaturated), soil at the handle touch zone. Same masks, different channel correlations: abrasion raises roughness and lightens albedo (fiber fusing), opposite of the hinge's polish. Why it contrasts: the hinge story is layered-film failure with metal exposure; the rope story is single-medium abrasion with fuzz - two histories, no shared channel edits, demonstrating that the field machinery (G05-03) is independent of the optical class (G05-02). Failure modes to check: moire at braid scale below 2 texels (fade the normal), sheen rim hard if sheenRoughness near 0, world-space braid swimming under rope movement (rest-space UVs, G05-03.5).
