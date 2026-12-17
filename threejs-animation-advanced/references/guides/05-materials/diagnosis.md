[All guides](../index.md)  /  [Material optics, wear and aging](index.md)

# Controlled comparisons and artificial-looking surfaces

**Guide 05** · Corrected PDF 28–31 · Original pages 33–36 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

**Related topics**  
[04 · diagnosis](../04-geometry/diagnosis.md) · [06 · diagnosis](../06-motion/diagnosis.md) · [07 · diagnosis](../07-cinematography/diagnosis.md) · [08 · diagnosis](../08-environments/diagnosis.md) · [09 · diagnosis](../09-rendering/diagnosis.md)

---

## G05-05 Diagnosis: Why Does It Look Artificial?

When a render looks wrong, the error is usually in exactly one subsystem - material, lighting, scale, normals, environment or tone mapping - and the fastest path is a controlled comparison that changes one suspect at a time. This chapter defines that protocol, the attribution table, and three case narratives.

### G05-05.1 The controlled comparison protocol

Fix the scene: one subject, one camera position, one exposure, one tone curve. Then change one thing at a time and read specific cues. The protocol uses three light arrangements and one neutral reference object, because each arrangement exposes a different lie:

#### Original Guide Page 34

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 31 -->

• Broad lighting (large soft key, environment dominant) is the identity test. Broad light should read the albedo and the channel set; if the surface still looks wrong in broad light, the material data itself is off (color-space tag, channel swap, wrong F0). Use a neutral 18% gray reference sphere beside the subject: linear 0.18 encodes to sRGB 0.461 (computed in G05-01.8), so the reference gives a known anchor for exposure and gamma sanity.

• Grazing lighting (key nearly tangent to the surface) is the microsurface test. Grazing light maximizes Fresnel: dielectrics rise toward their 80-degree reflectance (F0 0.04 climbs to about 0.41), metals barely change (iron 0.78 to about 0.86, computed). If a supposed dielectric blazes white or a supposed metal goes matte here, roughness/metalness are misassigned or normals are broken.

• Back lighting (key behind the subject) is the silhouette and translucency test: it reveals rim behavior, alpha frays, thin-part transmission (skin ears, bottle walls) and shadow mapping leaks.

While orbiting the camera under the broad rig, track one identifiable highlight (a window or panel reflection): it must stay coherent, move smoothly across the surface, and sit plausibly in the environment. A highlight that jumps, doubles, or sits at a wrong angle implicates the normal pipeline or the environment projection - not the albedo. The harness below is the minimum implementation: neutral reference spheres, a rig toggle, and the three arrangements wired to key position changes only, so exposure stays fixed.

Listing 5-1 diagnosis-harness.mjs - neutral reference and light toggles (author-written reference code)

````js
import * as THREE from 'three';
import { makeRasterRig } from './realism-env.mjs';
// One neutral reference: 18% gray diffuse + roughness probe set.
export function addReferenceSet(T, scene, { x = 0.0, z = -0.8 } = {}) {
  const g = new T.SphereGeometry(0.12, 48, 32);
  const mk = (rough, metal, rgb) => new T.MeshStandardMaterial({
    color: new T.Color().setRGB(...rgb), roughness: rough, metalness: metal });
  const gray = new T.Mesh(g, mk(0.7, 0, [0.18, 0.18, 0.18]));       // 18% gray
  const mirror = new T.Mesh(g, mk(0.02, 1, [0.95, 0.95, 0.95]));    // env probe
  const satin = new T.Mesh(g, mk(0.3, 0, [0.18, 0.18, 0.18]));      // lobe probe
  gray.position.set(x - 0.4, 0.12, z); mirror.position.set(x, 0.12, z);
  satin.position.set(x + 0.4, 0.12, z);
  scene.add(gray, mirror, satin);
  return { gray, mirror, satin, dispose() { g.dispose();
    [gray, mirror, satin].forEach((m) => m.material.dispose()); } };
}
// Three arrangements, same light object: only position changes; exposure fixed.
export const SHOTS = {
  broad:   [-2.5, 4.5, 3.5],     // large, soft, frontal-high
  grazing: [ 0.3, 0.6, 4.8],     // nearly tangent to the hero surface
  back:    [ 1.5, 3.0, -4.0],    // behind subject, rim test
};
export function setShot(rig, name) {
  rig.key.position.set(...SHOTS[name]);
  rig.key.shadow.needsUpdate = true;      // caster/light changed (A.2 rule)
}
````

Procedure: render the three shots for the suspect and for the reference set with identical exposure; compare the suspect's behavior against what Table 5-1 says each arrangement should show; attribute the fault to the first subsystem whose predicted cue contradicts the render. Never fix two suspicions at once - that is how tone-mapping compensation buries a color-space bug, the exact anti-pattern the source guide warns about (never compensate bad texture color space with light strength, Guide 03 C.5, orig. p. 37 / attachment p. 51).

| Symptom | First suspect | Distinguishing observation | Targeted remedy |
| --- | --- | --- | --- |
| Colors washed out or dull | color-space tag (albedo untagged sRGB, or data map tagged sRGB) | Reference gray reads wrong against its known 0.461 sRGB encode; error is uniform across materials | Fix texture.colorSpace per Table 1-2; never touch exposure |

#### Original Guide Page 35

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 32 -->

| Symptom | First suspect | Distinguishing observation | Targeted remedy |
| --- | --- | --- | --- |
| Everything slightly too dark / too bright | exposure or double tone mapping | Gray anchor off but hues intact; OutputPass applied twice in composer chain | One output owner; set toneMappingExposure once (G05-01.8) |
| Highlights blown, hue lost | tone curve choice or env overbright | Mirror sphere's env highlights clip; ACES desaturates saturated props at high luminance | Compare Neutral vs ACES on patches; scale env panels down (G05-01.8 calibration) |
| Surface looks flat-chalky | roughness over-raised / normal map missing or too weak | Grazing shot: no Fresnel sheen; mirror probe fine (env OK) | Lower roughness band, raise normalScale, re-check band texel counts |
| Looks like plastic, not metal | metalness below 1 or albedo is artistic color, not F0 | Diffuse term present under broad light; grazing rim weak | metalness = 1, measured linear F0 (Filament table) |
| Looks like metal, not paint | metalness on the paint layer / clearcoat missing | Broad light: reflection dominates diffuse; base color tints the reflection | metalness 0, base albedo diffuse, add clearcoat for lacquer (G05-02.4) |
| Speckled 'dirty everywhere' look | wear masks have no cause inputs (G05-03.4a) | Histogram single-modal; wear at random spots including impossible ones (undersides) | Rebuild masks from geometry + story (G05-03.3) |
| White glowing edges | chip rim mis-authored (G05-03.4b) | Rim brighter than Schlick bound at grazing (paint &gt; 0.41 at 80 deg means error) | Substrate swap with 2-4 texel band; raise rim roughness |
| Pattern slides over the surface in motion | world-space evaluation on moving asset (triplanar or wear in world coords) | Freeze camera, move object: pattern stays world-anchored | Switch to local/rest-space coordinates (G05-01.3, G05-03.5) |
| Blocky or stretched detail | UV stretch beyond 2.5 or texel density mismatch | Detail fine in one region, smeared in another; V3.4 stretch report | texelDensity pass or reproject (G05-01.2) |
| Normal seams / facet cracks | tangent frame mismatch at UV seams; hard edges without split normals | Seam line visible under grazing light only | Duplicate seam vertices, rebuild tangents (G05-01.2); MikkTSpace-consistent bakes |
| Shadow edge shimmers | shadow frustum resnapping each frame | Edge crawl synchronized with camera motion; fit changes when bounds change | Freeze half-extents, snap center to texel grid (G05-01.8) |
| Contact black and crusty | shadow bias too high or AO radius too large | Occurs where objects nearly touch; AO radius larger than contact feature | Scale AO radius to contact size; bias sweep per Guide 02 B.2 |
| Reflects things that are not there | environment mismatch (env says studio, scene says room) | Mirror probe shows panels the scene lacks; horizon mismatch | Rebake procedural env to match scene story (G05-01.8) |
| Glass looks like tinted plastic | transmission/ior/thickn ess mis-set | Background does not refract (transmission 0) or no parallax (thickness 0) | Set per G05-04.6; check closed manifold |

Table 5-1: Symptom to subsystem attribution. Use with the three-shot protocol; remedy one subsystem per iteration.

### G05-05.3 Case narratives

Case 1 - the chalky hinge. A painted hinge renders pale with weak highlights. Broad shot: reference gray reads correctly, so exposure and gamma are sane - material data is the suspect. Grazing shot: no sheen at all; the albedo texture turns out to be exported with a sRGB tag while the pipeline author assumed raw linear, double-decoding the color. Remedy: retag albedo SRGBColorSpace (Table 1-2), leave exposure untouched. Verify: broad shot now matches the paint hex's intended linear decode (0.0685, 0.1022, 0.1620 from the worked example) and the ORM

#### Original Guide Page 36

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 33 -->

roughness band shows a proper sheen.

Case 2 - the trembling shadow. Weathered hinge shadows crawl at the contact line. The shimmer synchronizes with camera motion, not object motion: the shot rig refits bounds every frame and the texel grid re-snaps. Remedy: freeze half-extents for the shot (fixedHalf), snap the fit center to the texel grid (Listing 1-5 does both), and set shadow.needsUpdate only when a caster moves. Verify with the three-shot protocol: broad shot's contact shadow is stable, and peter-panning stays within 1% of object size (the source's stated acceptance criterion, Guide 01 §14.2, orig. pp. 52-53 / attachment pp. 13-14).

Case 3 - the hot rim. Chipped edges glow white in every light. Grazing shot: rim reflectance far above the Schlick bound for either paint (0.41 at 80°) or iron (about 0.86) - so the rim is not Fresnel, it is a material error. Inspection: the chip mask was painted into albedo as a lighten-only operation with roughness untouched. Remedy: apply the full substrate swap (Listing 4-2) with a 3-texel transition and rim roughness 0.3. Verify: rim now brightens per physics and the photometric jump (chip 0.3904 vs paint 0.0499 diffuse luminance in the worked light) is rationed to real contact zones only.
