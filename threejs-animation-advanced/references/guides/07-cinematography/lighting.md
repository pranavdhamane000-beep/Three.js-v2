[All guides](../index.md)  /  [Cinematography and direction](index.md)

# Motivated light, starting rigs, ratios and exposure

**Guide 07** · Corrected PDF 21–23 · Original pages 24–27 · [Page map](../coverage.md)

> **Correction check.** Check sensor fit and shake decay against the audit. The workshop review identifies discrepancies between the shot sheets and the example scene. See [technical audit](audit.md).

**Original diagrams**  
[Figure 5.1 on p. 25](../../corrected-research-guides/.working/07-cinematography-and-direction-complete.pdf#page=25)

**Related topics**  
[04 · lamp](../04-geometry/lamp.md) · [04 · lamp assembly](../04-geometry/lamp-assembly.md) · [05 · metals](../05-materials/metals.md) · [05 · dielectrics](../05-materials/dielectrics.md) · [05 · fabric glass skin](../05-materials/fabric-glass-skin.md) · [09 · accumulation](../09-rendering/accumulation.md)

---

## Chapter 5 Lighting and Exposure for Direction

Lighting is direction made visible: where light falls is what the audience looks at, and the ratio between key and shadow is what a frame "feels like". This chapter treats lighting as a numeric, reviewable system - motivated three-point construction (5.1), calibrated starting rigs for the five standard situations (5.2), photometric units and a calibration procedure (5.3), tone-mapping choices with their release history (5.4), shadows and contact (5.5), atmosphere (5.6), and frame-anchored light choreography (5.7). All starting values are calibration starting points, not physical guarantees - the source guide states this explicitly and this volume repeats it (G03 C.0/C.1 | att. pp.20-21).

### 5.1 Motivated three-point lighting

The three-point model is a vocabulary, not a template: a key is the dominant source and should be motivated - the audience can point at a plausible in-world origin (window, lamp, sky); a fill lifts shadows without announcing itself (typically 1/4 to 1/2 of the key's contribution on the same surface - a 4:1 ratio is exactly two stops, log2(4) = 2); a rim or back light separates subject from background by grazing edges (typically about half the key's strength). The source recipe for cinematic raster work is a warm key with a cool fill:

DirectionalLight(0xfff1d8, 3.0) from up-left-behind plus a HemisphereLight(0xbfd8e8, 0x8a7a5a, 0.5),

shadow-casting key, scene fog for depth - explicitly labeled "starting values, not universal physical calibration" (G03 p.4 | att. p.17). Warm key / cool fill reads as interior warmth against the world; the reverse reads clinical or cold. For PBR scenes add a procedural environment (RoomEnvironment through PMREMGenerator on the legacy path) rather than an imported HDR - the asset-free rule of this series - and keep its render target alive while sampled, released through the resource owner (G03 p.4 | att. p.17).

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 22 -->

#### Original Guide Page 25

Figure 5.1 - Three-point rig in camera-relative coordinates (subject radius R). Key up-left-front, fill opposite at a quarter of the

measured contribution, rim behind and above at about half. The rig is authored relative to the camera basis at shot setup (G03 C.2 | att. p.22).

### 5.2 Numerical starting rigs

The five canonical situations below come from G03 C.2 (att. p.22) with their numeric arrangements; each row is a complete starting point in metres-relative-to-subject terms (R = subject radius; subject at origin facing camera). "Env" is the environment-light multiplier on top of direct lights.

| Rig | Key / fill / rim arrangement | Environment / visual target |
| --- | --- | --- |
| Product studio | Key panel at (-3R, 3R, 4R), size 2R x 3R; fill opposite at 1/4 of measured key contribution; rim behind at 1/2 | 2-3 angular HDR-style panels generated procedurally; neutral gradient; inspect continuous specular highlights |
| Cinematic interior | Warm spot at (-2R, 3R, 2R); cone 30-45 deg; penumbra 0.3-0.65; cool fill from window side at \~1/5 key | Environment 0.2-0.6 starting multiplier; practical sources visible locally; dark room, not black metal |
| Outdoor daytime | Directional sun from elevated angle 35-60 deg; hemisphere: cool sky, warm ground; keep sun and fill distinct | Sky gradient + PMREM; do not duplicate a bright solar disk in the skybox; ground contacts and stable distant shadows |
| Night / neon | Cool moon key at low intensity; warm point/spot practicals; bright emissive geometry kept localized | Environment 0.05-0.25; protect highlights, preserve silhouette; emissive materials do NOT light neighbors by themselves |
| Illustrative toon | One directional key; reduced lower-hemisphere contribution; 3-4 band ramp; rim controlled separately | PBR IBL only for PBR props; banded AO; avoid bleach from many competing lights |

Table 5.1 - Numerical light rigs (G03 C.2 | att. p.22), condensed

Camera-relative placement is an authoring helper, not a physical rig: compute a basis from the camera (back = normalize(camera - center), right = up × back, up = back × right), place lights by rig-point (x, y, z)·R offsets in that basis, and then freeze the rig in world space for the shot unless the light is deliberately camera-linked - a key that follows the camera during a dolly is a different creative decision and must be labeled as such (G03

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 23 -->

#### Original Guide Page 26

> **VERIFIED CORRECTION — SECTION 4.4 (CAMERA-SHAKE.MJS) — FIXED TRAUMA DECAY DOUBLE-COUNTING**

> Fixed evaluateTraumaAtFrame  so each impulse decays independently and clamps at 0  before summing ( max(0, add - decay \* dt) ), preventing old impulses from subtracting from newer impacts.

C.2 | att. p.22). Near-vertical views need the alternate-up handling of Section 4.3. Every rig ends with a fitted shadow camera: fit the key's orthographic frustum to the relevant caster/receiver bounds before increasing map size.

rig-basis.mjs (camera-relative rig point helper, adapted from G03 C.2 | att. p.22; author-adapted, unexecuted)

````js
import * as THREE from 'three';
// Basis is computed ONCE at shot setup and then held in world space.
export function makeRigBasis(camera, center = new THREE.Vector3(0, 1, 0)) {
  const back = camera.position.clone().sub(center).normalize();
  const right = new THREE.Vector3(0, 1, 0).cross(back).normalize();
  const up = back.clone().cross(right);
  return { back, right, up, center,
    rigPoint(x, y, z, R) {                    // x right, y up, z toward camera
      return center.clone()
        .addScaledVector(right, x * R)
        .addScaledVector(up, y * R)
        .addScaledVector(back, z * R);
    } };
}
// Usage (cinematic interior rig, subject radius R):
// const rig = makeRigBasis(camera, subjectCenter);
// key.position.copy(rig.rigPoint(-2, 3, 2, R));      // warm spot, 30-45 deg cone
// key.target.position.copy(rig.center); scene.add(key, key.target);
// fill.position.copy(rig.rigPoint(4, 1.5, 3, R));    // cool fill ~1/5 of key
````

Rectangular panels deserve a note because briefs ask for them constantly: RectAreaLight integrates a finite panel through LTC tables and gives soft specular response on PBR materials, but it does not cast shadows and requires

RectAreaLightUniformsLib.init() on the legacy renderer (the WebGPU path uses

RectAreaLightTexturesLib with THREE.RectAreaLightNode.setLTC(...)) \[23\]; pair the panel with a fitted key shadow when contact grounding matters. For patterned practicals (window blinds, venetian shutters), a procedural light cookie - a small canvas-generated grayscale map assigned to the spot - produces bar shadows with no imported textures; keep the texture in the owner's dispose list and test alpha/color conventions on the pinned build (G03 C.3 | att. p.23).

### 5.3 Photometry: units, ratios and the calibration procedure

Renderer RGB values are not calibrated sensor readings; the volume uses photometric relations as a consistent bookkeeping system (G03 C.1 | att. p.21). The four relations that matter: an ideal point source delivers illuminance E = I · max(0, N·L) / r2 (lux), with intensity I = luminous flux / (4·pi) for an isotropic source; a

Lambertian surface returns radiance L = rho · E / pi; exposure in stops is multiplicative, exposureMultiplier = 2deltaEV (+1 stop doubles linear values); and perceived luminance of linear RGB is Y = 0.2126·R + 0.7152·G +

0.0722·B. Worked example (computed): a 500 lm bulb has I = 39.8 cd; at 1.5 m normal incidence E = 17.7 lx; the same bulb 0.55 m from a face delivers about 132 lx - which is why a desk-lamp practical reads as a strong key in a dim room. Two ratio facts used repeatedly: a 4:1 key-to-fill ratio is two stops of difference, measured on the same region with only key, then only fill, enabled; doubling a scene's scale quarters point-light lux at the same cd, so either keep the metre scale or scale intensities by s2 (directional intensities are scale-invariant).

The calibration procedure turns these into a per-project exposure lock (G03 C.1 | att. p.21). Build calibration props in code: a diffuse gray card (linear reflectance 0.18 - its sRGB display code is about 0.461, NOT hex 0x2e2e2e, which would be a double gamma error), a white patch, a black patch, a mirror sphere and roughness spheres at 0.1 / 0.3 / 0.6. Render contribution passes - environment only, key only, fill only - with a

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 24 -->

#### Original Guide Page 27

fixed camera and no bloom or grade; read scene-linear values from a linear render target and compute patch medians and ratios (a final PNG cannot measure linear light without inverting the known transfer and tone curve). Adjust key/fill/ambient first, exposure last, with exactly one exposure owner; evaluate candidate tone curves on the same saturated patches; then lock exposure and curve across adjacent shots and animate them only when the story requires adaptation.
