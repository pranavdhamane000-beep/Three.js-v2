[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Instanced wind and shadow listing

**Guide 08** · Corrected PDF 39–40 · Original pages 48–50 · [Page map](../coverage.md)

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Instance wind and shadows](study-wind.md)

---

### 10.6 env-wind.mjs - instanced wind with shadow parity

Adapted from Guide 03’s verified installWind (03, pp. 26, 41-42 / att. 32, 41-42) with one declared extension: a spatial gust term sampled in the vertex shader from the instance’s world position (a small seeded hash noise advected along the wind direction), so gusts travel across the canopy as Chapter 6 requires. The contract checks, the depth/distance material patching and the restore-on-dispose behavior are preserved exactly.

#### Original Guide Page 49

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 48 -->

````js
// env-wind.mjs - wind on InstancedMesh (adapted from 03, att. 32, 41-42)
function insert(source, token, extra) {
  if (!source.includes(token)) throw Error('missing shader token ' + token);
  return source.replace(token, token + '\n' + extra);
}
export function windOffset(y, root, height, amp, omega, t, phase) {
  const u = Math.max(0, Math.min(1, (y - root) / height));
  const a = amp * Math.sin(omega * t + phase);
  return { offset: a * u * u,
           slope: (y > root && y < root + height) ? 2 * a * u / height : 0 };
}
export function installWind(THREE_, mesh, { root = 0, height = 2.4,
    amp = 0.14, omega = 2, dir = [1, 0], phases, gustSeed = 17 } = {}) {
  if (!mesh.isInstancedMesh || Array.isArray(mesh.material) ||
      mesh.isSkinnedMesh ||
      Object.keys(mesh.geometry.morphAttributes).length || !(height > 0) ||
      phases?.length !== mesh.instanceMatrix.count || !Math.hypot(...dir))
    throw Error('wind contract');
  const oldM = mesh.material;
  if (oldM.onBeforeCompile !== THREE_.Material.prototype.onBeforeCompile ||
      oldM.displacementMap || oldM.alphaTest > 0 || oldM.transparent ||
      oldM.normalMap)
    throw Error('compose custom materials explicitly; opaque base only');
  const g = mesh.geometry.clone();
  g.setAttribute('windPhase',
    new THREE_.InstancedBufferAttribute(Float32Array.from(phases), 1));
  const t = { value: 0 };
  const d = new THREE_.Vector2(...dir).normalize();
  const uniforms = { windT: t, windRoot: { value: root },
    windHeight: { value: height }, windAmp: { value: amp },
    windOmega: { value: omega }, windDir: { value: d },
    windGustSeed: { value: gustSeed } };
  const GUST_GLSL = `
    float gustHash(vec2 p) {                     // seeded, pure (Ch. 2)
      vec2 k = vec2(floor(p.x * 4.0), floor(p.y * 4.0)) + windGustSeed;
      return fract(sin(k.x * 127.1 + k.y * 311.7) * 43758.5453);
    }
    float gust(vec2 wxz, float time) {           // advected along windDir
      vec2 p = wxz * 0.06 - windDir * time * 0.7;
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = gustHash(i), b = gustHash(i + vec2(1, 0));
      float c = gustHash(i + vec2(0, 1)), dd = gustHash(i + vec2(1, 1));
      return mix(mix(a, b, f.x), mix(c, dd, f.x), f.y);
    }`;
  function patch(m, normals) {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = `attribute float windPhase;
        uniform float windT, windRoot, windHeight, windAmp, windOmega;
        uniform vec2 windDir; uniform float windGustSeed;
        ${GUST_GLSL}
        vec2 wind(float y, vec2 wxz) {
          float u = clamp((y - windRoot) / windHeight, 0.0, 1.0);
          float gust = gust(wxz, windT);         // ADAPTATION: spatial gust
````

#### Original Guide Page 50

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 49 -->

````js
          float ampI = windAmp * (0.75 + 0.5 * gust);
          float a = ampI * sin(windOmega * windT + windPhase);
          float deriv = (y > windRoot && y < windRoot + windHeight)
            ? 2.0 * a * u / windHeight : 0.0;
          return vec2(a * u * u, deriv);
        }\n` + s.vertexShader;
      if (normals) s.vertexShader = insert(s.vertexShader,
        '#include <beginnormal_vertex>',
        `vec2 wslope = wind(position.y, position.xz);
         objectNormal.y -= wslope.y * dot(windDir, objectNormal.xz);`);
      s.vertexShader = insert(s.vertexShader, '#include <begin_vertex>',
        'transformed.xz += windDir * wind(position.y, position.xz).x;');
    };
    m.customProgramCacheKey = () => `wind-v2-gust-${normals}`;
    return m;
  }
  const m = patch(oldM.clone(), true);
  const depth = patch(new THREE_.MeshDepthMaterial({
    depthPacking: THREE_.RGBADepthPacking, side: m.side }), false);
  const point = patch(new THREE_.MeshDistanceMaterial({ side: m.side }), false);
  const oldG = mesh.geometry, oldD = mesh.customDepthMaterial,
        oldP = mesh.customDistanceMaterial, oldCull = mesh.frustumCulled;
  mesh.geometry = g; mesh.material = m;
  mesh.customDepthMaterial = depth; mesh.customDistanceMaterial = point;
  mesh.frustumCulled = false;                   // conservative (03 recipe)
  return {
    update(time) { t.value = time; },           // call before all passes
    dispose() {
      mesh.geometry = oldG; mesh.material = oldM;
      mesh.customDepthMaterial = oldD; mesh.customDistanceMaterial = oldP;
      mesh.frustumCulled = oldCull;
      g.dispose(); m.dispose(); depth.dispose(); point.dispose();
    }
  };
}
````

Listing 14. env-wind.mjs - complete (03 recipe + declared gust extension). (continued over 2 cards)
