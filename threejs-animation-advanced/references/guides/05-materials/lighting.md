[All guides](../index.md)  /  [Material optics, wear and aging](index.md)

# Photometry, environment lighting, shadows, exposure and roughness

**Guide 05** · Corrected PDF 13–17 · Original pages 16–20 · [Page map](../coverage.md)

> **Correction check.** The audit revises the blur implementation, color transfer, layer arithmetic and lighting in the hinge example. The skin section has a separate correction to its diffuse term. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Color, luminance, photometry, Fresnel and noise](study-optics.md)

**Related topics**  
[05 · color](color.md) · [07 · atmosphere](../07-cinematography/atmosphere.md) · [09 · capture](../09-rendering/capture.md)

---

#### Original Guide Page 16

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 13 -->

### G05-01.8 Lighting, environment, shadow fitting, exposure

Object-independent lighting means: given any scene (bounds, scale, style), configureLighting(scene, preset) produces a correct, well-exposed, shadow-safe rig without per-object tuning (Guide 01 §14.1, orig. pp. 51-52 / attachment pp. 12-13). Three mechanisms make this practical on modern three.js: physical light units (r155+), scene.environmentIntensity (r163+; verified present in r187 alongside backgroundIntensity, backgroundBlurriness, backgroundRotation and environmentRotation), and PMREMGenerator for baking any procedural environment into image-based lighting. Light selection follows the physical table: DirectionalLight for sun/moon/key (distance does not control brightness), PointLight intensity in candela with E = I cos θ / r2, SpotLight for localized keys,

RectAreaLight for studio panels (LTC approximation; no native rect castShadow on the raster path), HemisphereLight as art-directable sky/ground fill that must not be read as traced GI (Guide 01 A.1, orig. p. 83 / attachment p. 19).

Scale and energy policy (Guide 01 A.1, orig. p. 83 / attachment p. 19) Declare 1 scene unit = 1 metre before selecting light distances; re-evaluate inverse-square sources when scale changes. Never add numeric candela, directional intensity and environment intensity as though all represented the same units - calibrate using a linear gray patch and recorded exposure instead. Numeric anchors (computed, hinge_calc.py): 100 cd at 2 m gives 25 lx perpendicular; at 4 m, 6.25 lx. A 500 lm isotropic bulb is 39.79 cd. 18% gray at linear reflectance 0.18 encodes to sRGB 0.461 - not hex 0x2e2e2e, which is linear 0.18 mis-encoded as sRGB.

Environments are generated, never imported. The verified asset-free path: bake an equirectangular linear radiance (sky gradient, ground, soft angular panels as distant emitters), wrap it in a FloatType DataTexture with LinearSRGBColorSpace

and EquirectangularReflectionMapping, filter it once through

PMREMGenerator.fromEquirectangular, assign scene.environment, and keep the derived target alive while it is referenced (Guide 02 B.3-B.4, orig. pp. 72-73 / attachment pp. 31-32). Panels approximate distant studio emitters and are not finite local sources; do not also add a direct sun if the HDR disk already accounts for its energy. RoomEnvironment (official addon, verified present in r187 examples/jsm) is the ready-made studio variant; the Sky addon (Preetham model) can double as background and lighting source. The lifecycle owner below restores the previous environment on dispose.

Shadow fitting uses light-space bounds of the relevant casters and receivers, not the infinite ground plane. The fit projects every corner of the bounds onto the light's right/up/back axes, allocates half-extents with a margin and a half-texel snap allowance ((hi - lo) / 2 + margin) / (1 - 1/N), snaps the center to the texel grid, and derives near/far from padded depth extents (Guide 01 A.2, orig. p. 84 / attachment p. 20; implementation 02/advanced-math.mjs, attachment pp. 59-60). Freeze the x/y half-extents per shot where possible - extent changes shimmer even when snapped - and union swept bounds over animated subjects. Bias discipline: start near -0.0001 normalized depth, adjust in small steps by observed artifact; normalBias reference is about 0.5 world texel (Guide 02 B.2, orig. p. 71 / attachment p. 30). Resolution check: a 12 m fitted width at 2048 is 5.86 mm/texel - halve the fitted width before doubling the map size, and use cascades (CSM addon, verified in r187 examples/jsm/csm) only when the fixed fit cannot resolve.

#### Original Guide Page 17

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 14 -->

Correction adopted for shadows (Guide 01 A.2, orig. p. 84 / attachment p. 20) Do not use PCFSoftShadowMap as the default soft look. Select PCFShadowMap for the pinned legacy renderer and validate node shadow filtering separately. A static shadow map is invalid when any participating caster or light changes - opt into shadow.autoUpdate = false only after the first valid update and only while nothing moves; otherwise set light.shadow.needsUpdate = true before each moving-caster render. This overrides the earlier §14.1 preset wording that suggested PCFSoftShadowMap; the later revision wins.

Exposure and tone mapping are one owner and run exactly once. Pipeline invariants (Guide 01 §15.1, orig. p. 52 / attachment p. 14): renderer.outputColorSpace = THREE.SRGBColorSpace; tone mapping set once - NeutralToneMapping for product-style output (present in r187 constants), ACESFilmic or AgX for cinematic looks, NoToneMapping for unlit/toon-flat; renderer.toneMappingExposure is global. On the EffectComposer path, OutputPass applies tone mapping and sRGB conversion together and must be the last tone-mapping pass; on the node RenderPipeline path it is automatic. Calibration procedure (Guide 03 C.1, orig. p. 33 / attachment p. 47): create a diffuse gray card, white and black patches, a mirror sphere and roughness spheres 0.1/0.3/0.6; render contribution passes with environment, key and fill separately; read scene-linear medians from a linear target (a final PNG cannot measure linear light without inverting the known transfer and tone curve); adjust key/fill/ambient first, exposure last; compare Neutral vs ACES on the same saturated patches; then lock exposure and curve across adjacent shots.

Listing 1-5 realism-env.mjs - shadow fit, procedural HDR environment, PMREM lifecycle, rig (consolidated from

02/advanced-math.mjs and 02/advanced-lighting.mjs, attachment pp. 59-62; author-written reference code, API verified against three@0.187.0)

````js
import * as THREE from 'three';
// ---------- light-space shadow fit (Guide 02 B.1; advanced-math.mjs) ----------
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1],
                          a[2] * b[0] - a[0] * b[2],
                          a[0] * b[1] - a[1] * b[0]];
const unit3 = (a) => { const n = Math.hypot(...a); return [a[0] / n, a[1] / n, a[2] / n]; };
export function boxCorners(min, max) {
  return [0, 1, 2, 3, 4, 5, 6, 7].map((b) =>
    min.map((v, i) => (b & (1 << i) ? max[i] : v)));
}
export function fitSunBox(points, back, { mapSize = 2048, margin = 0.15,
                                        depthPad = 0.2, fixedHalf = null } = {}) {
  const z = unit3(back);
  const hint = Math.abs(z[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0];   // pole-safe up
  const x = unit3(cross3(hint, z)), y = cross3(z, x), axes = [x, y, z];
  const lo = axes.map((a) => Math.min(...points.map((p) => dot3(p, a))));
  const hi = axes.map((a) => Math.max(...points.map((p) => dot3(p, a))));
  const mid = lo.map((v, i) => (v + hi[i]) / 2);
  // half-extent includes margin and a half-texel snap allowance (1 - 1/N)
  const h = [0, 1].map((i) => (Math.max((hi[i] - lo[i]) / 2, 1e-4) + margin)
                              / (1 - 1 / mapSize));
  if (fixedHalf !== null) h.splice(0, 2, ...fixedHalf);   // frozen shot extent
  const texel = h.map((a) => (2 * a) / mapSize);
  const sx = Math.round(mid[0] / texel[0]) * texel[0];    // snap center
  const sy = Math.round(mid[1] / texel[1]) * texel[1];
  const target = [sx * x[0] + sy * y[0] + mid[2] * z[0],
                  sx * x[1] + sy * y[1] + mid[2] * z[1],
                  sx * x[2] + sy * y[2] + mid[2] * z[2]];
  const position = [sx * x[0] + sy * y[0] + (hi[2] + depthPad) * z[0],
                    sx * x[1] + sy * y[1] + (hi[2] + depthPad) * z[1],
                    sx * x[2] + sy * y[2] + (hi[2] + depthPad) * z[2]];
  return { position, target, up: y, right: x, back: z, half: h, texel,
           near: depthPad / 2, far: hi[2] - lo[2] + 2 * depthPad };
}
````

#### Original Guide Page 18

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 15 -->

````js
export function applySunFit(T, light, min, max, opts = {}) {
  const f = fitSunBox(boxCorners(min, max), opts.back ?? [-1, 2, 1], opts);
  light.position.fromArray(f.position);
  light.target.position.fromArray(f.target);
  light.updateMatrixWorld(true); light.target.updateMatrixWorld(true);
  const s = light.shadow, c = s.camera;
  c.up.fromArray(f.up);
  Object.assign(c, { left: -f.half[0], right: f.half[0],
                     bottom: -f.half[1], top: f.half[1],
                     near: f.near, far: f.far });
  c.updateProjectionMatrix();
  const n = opts.mapSize ?? 2048;
  if (s.map && (s.mapSize.x !== n || s.mapSize.y !== n))
    throw Error('recreate shadow owner before changing allocated map size');
  s.mapSize.set(n, n);
  s.bias = opts.bias ?? -0.0001;
  s.normalBias = opts.normalBias ?? 0.5 * Math.max(...f.texel);
  s.needsUpdate = true;
  return f;
}
// ---------- procedural HDR environment (Guide 02 B.3; bakeRadiance) ----------
const clamp01 = (x, a, b) => Math.max(a, Math.min(b, x));
const sstep = (a, b, x) => { const t = clamp01((x - a) / (b - a), 0, 1);
                             return t * t * (3 - 2 * t); };
export function bakeRadiance(width, height, config = {}) {
  const { sky = [0.45, 0.65, 1], ground = [0.06, 0.045, 0.035],
          panels = [], maxRadiance = 100 } = config;
  if (width !== height * 2 || width < 4) throw Error('equirect must be 2:1');
  const lobes = panels.map(({ direction, radius, softness = 0.15, rgb }) => ({
    d: unit3(direction), outer: Math.cos(radius),
    inner: Math.cos(radius * (1 - softness)), rgb }));
  const data = new Float32Array(width * height * 4);
  for (let j = 0; j < height; j++) {
    const lat = ((j + 0.5) / height - 0.5) * Math.PI;
    for (let i = 0; i < width; i++) {
      const phi = ((i + 0.5) / width - 0.5) * 2 * Math.PI;
      const dir = [Math.cos(lat) * Math.cos(phi), Math.sin(lat),
                   Math.cos(lat) * Math.sin(phi)];
      const w = sstep(-0.2, 0.35, dir[1]);
      const rgb = ground.map((g, k) => g + (sky[k] - g) * w);
      for (const l of lobes) {
        const a = sstep(l.outer, l.inner, dot3(l.d, dir));
        for (let k = 0; k < 3; k++) rgb[k] += a * l.rgb[k];
      }
      const idx = 4 * (j * width + i);
      for (let k = 0; k < 3; k++) data[idx + k] = Math.min(maxRadiance, rgb[k]);
      data[idx + 3] = 1;
    }
  }
  return data;
}
// ---------- raw HDR + PMREM lifecycle (Guide 02 B.4; makeHDR/installLegacyIBL) ----------
export function makeHDR(T, width = 1024, config = {}) {
  const height = width / 2;
  const data = bakeRadiance(width, height, config);
  const tex = new T.DataTexture(data, width, height, T.RGBAFormat, T.FloatType);
  tex.colorSpace = T.LinearSRGBColorSpace;
  tex.mapping = T.EquirectangularReflectionMapping;
  tex.minFilter = tex.magFilter = T.LinearFilter;
  tex.wrapS = T.RepeatWrapping; tex.wrapT = T.ClampToEdgeWrapping;
  tex.generateMipmaps = false; tex.needsUpdate = true;
  return tex;
}
// Legacy only; node and path profiles consume the raw source directly.
export function installLegacyIBL(T, renderer, scene, raw, intensity = 1) {
  const previous = scene.environment, previousI = scene.environmentIntensity;
  const generator = new T.PMREMGenerator(renderer);
  let target;
````

#### Original Guide Page 19

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 16 -->

````js
  try { target = generator.fromEquirectangular(raw); }
  finally { generator.dispose(); }              // generator dies after the bake
  scene.environment = target.texture;
  scene.environmentIntensity = intensity;
  let dead = false;
  return { target, dispose() {
    if (dead) return; dead = true;
    if (scene.environment === target.texture) {
      scene.environment = previous;
      scene.environmentIntensity = previousI;
    }
    target.dispose();                            // raw remains caller-owned
  } };
}
// ---------- preset rig (Guide 02 advanced-lighting.mjs makeRasterRig) ----------
export function makeRasterRig(T, scene, { min, max, style = 'studio',
                                          mapSize = 2048, back = [-1, 2, 1] } = {}) {
  const presets = {
    studio:    [0xffefd9, 3.0,  0xbad5ff, 0.38, 0x6b5c50],
    cinematic: [0xffc78a, 3.0,  0x789ccc, 0.22, 0x48403a],
    outdoor:   [0xfff1d6, 3.5,  0xbad9ff, 0.55, 0x7b755a],
    toon:      [0xfff6de, 2.2,  0xaec8ed, 0.18, 0x68615a],
    night:     [0x8daeff, 0.65, 0x6684bd, 0.12, 0x292b3b],
  };
  if (!presets[style]) throw Error('unsupported preset');
  const [kc, ki, fc, fi, gc] = presets[style];
  const key = new T.DirectionalLight(kc, ki);
  const fill = new T.HemisphereLight(fc, gc, fi);
  key.castShadow = true;
  scene.add(key, key.target, fill);
  let f;
  try { f = applySunFit(T, key, min, max, { mapSize, back }); }
  catch (e) { scene.remove(key, key.target, fill); key.shadow.dispose(); throw e; }
  let dead = false;
  return { key, fill, fit: f, dispose() {
    if (dead) return; dead = true;
    scene.remove(key, key.target, fill); key.shadow.dispose();
  } };
}
// Static-shot opt-in after the first valid update (A.2 correction):
//   rig.key.shadow.autoUpdate = false; rig.key.shadow.needsUpdate = true;
// Before each moving-caster render: rig.key.shadow.needsUpdate = true;
````

### G05-01.9 Roughness, reflected light and visible highlights

Roughness is not texture - it is the statistical width of the microfacet normal distribution, and everything a viewer reads as polished versus matte comes from how that width reshapes the reflected lobe. three.js converts the perceptual parameter to the GGX alpha as alpha = roughness2 (the perceptual-to-roughness remap also used by

Filament, which documents the choice as perceptually motivated). At roughness 0.1 the lobe is a tight point: you see the environment's bright sources as small sharp highlights that move when the view or surface moves. At 0.5 the lobe spreads: the same sources smear into broad sheens and the surface reads as matte but still has an identifiable bright side. At 0.9 the lobe is so wide that reflected light approaches a diffuse haze and highlights stop being identifiable - which is why over-raising roughness is a classic way to make metal look like plastic.

Fresnel governs how much light the surface reflects at each angle. For the dielectrics that dominate real objects, F0 - the reflectance at normal incidence - follows from the index of refraction:

F0 = ((n - 1) / (n + 1))2, so glass (n = 1.5) gives 0.04 (computed: 0.0400)

Schlick: F(θ) = F0 + (1 - F0) (1 - cos θ)5

The Schlick curve for F0 = 0.04, computed for this guide (hinge_calc.py): F = 0.0400 at 0°, 0.0400 at 30°, 0.0700 at 60°, 0.4099 at 80°. The lesson for materials is that flat-looking dielectrics live near 4% reflectance until grazing

#### Original Guide Page 20

<!-- Complete Guide 05 - Material Realism, Imperfections and Surface Aging Three.js r187 / WebGLRenderer Z.ai agent guide series 17 -->

angles make them mirror-like - which is why a matte plastic still shows strong window reflections when you look across it. Metals have colored, high F0: measured linear values from the Filament table include iron (0.77, 0.78, 0.78), copper (0.97, 0.74, 0.62), gold (1.00, 0.85, 0.57), aluminum (0.91, 0.92, 0.92), silver (0.97, 0.96, 0.91) and titanium (0.76, 0.73, 0.69) (Filament, Table fNormal for common metals). Iron at the same 18° view angle computes F = (0.7700, 0.7800, 0.7800), and at 80° grazing rises to (0.8586, 0.8648, 0.8648) - the metal barely changes, the dielectric changes hugely. Two practical guards follow. First, aliasing: very low roughness on analytical lights produces fireflies; the Frostbite engine clamps roughness at 0.045 for analytical lights, and a similar guard is a reasonable default for bright small sources in three.js. Second, ownership of brightness: highlights should come from the environment and lights, never from painting bright pixels into albedo - rebuilding highlights by raising the environment or adding emissive color is the material-error mask that G05-05 undoes.

The worked numbers are reused in G05-06.3: under the key light at NdotL = 0.5256 with intensity 3.0, the incident term E = 1.5767; the weathered hinge's final albedo yields a Lambert diffuse radiance of about (0.1232, 0.1150, 0.1229) with luminance 0.1173, the intact paint alone would give 0.0499, and the bare-steel chip gives 0.3904 - nearly four times the intact paint, which is exactly why uncontrolled chipping reads as noise: it is not the color of the chip, it is the photometric energy jump that must be rationed to believable places.
